// Bausteine für den Test-Modus des Serien-Editors (editor/SeriesEditor.tsx): Einstellungen oben, Punkte-Feld und Hinweise
// an jeder Aufgabe. Ein Test ist eine Aufgabenserie mit kind "test" (Worksheet.exam: Einstellungen und Punkte).
// Vertrag: src/shared/exam-types.ts, Ablauf: docs/TEST-MODUS.md.
import { DEFAULT_EXAM_SETTINGS, type ExamSettings } from "../../shared/exam-types";
import type { Task } from "../../content";
import type { Level } from "../../content/types";
import { laterStepGivesAway } from "../../content/examFit";
import { canVary } from "../../content/formKey";
import "./teacher-exam.css";

export const DEFAULT_TIMED_MINUTES = 20;

/** Testteil des Entwurfs im Editor */
export interface TestPart {
  settings: ExamSettings;
  /** Bearbeitungszeit angehakt (die Minuten stehen dann in settings.minutes) */
  timed: boolean;
}

export const defaultTestPart = (): TestPart => ({ settings: { ...DEFAULT_EXAM_SETTINGS }, timed: false });

/** Standardpunkte einer Aufgabe: ein Punkt je Schritt */
export const defaultPoints = (task: Pick<Task, "steps">) => String(Math.max(1, task.steps.length));

/** Punktzahl aus dem Feld (0,25 bis 100 in Vierteln), sonst null */
export function parsePoints(text: string): number | null {
  const value = Number(text.trim().replace(",", "."));
  if (!text.trim() || !Number.isFinite(value) || value < 0.25 || value > 100) return null;
  return Math.round(value * 4) / 4;
}

export const fmt = (value: number) => String(Math.round(value * 100) / 100).replace(".", ",");

/** Einstellungen in einer Zeile für Listen und das Verteilen */
export function settingsText(settings: ExamSettings): string {
  return [
    settings.variants ? "eigene Werte je Kind" : "gleiche Aufgaben für alle",
    settings.navigation ? "Springen erlaubt" : "nur vorwärts",
    settings.startCode ? "mit Startcode" : "ohne Startcode",
    settings.minutes ? `${settings.minutes} Minuten` : "ohne Zeitgrenze",
  ].join(" · ");
}

const varyCache = new Map<string, boolean>();
/** Lässt sich die Aufgabe variieren? (gemerkt, das Ziehen ist aufwendig) */
function varies(blockId: string, level: Level, task: Task): boolean {
  const key = `${blockId}|${level}|${task.key}`;
  let value = varyCache.get(key);
  if (value === undefined) {
    try { value = canVary(blockId, level, task); } catch { value = true; }
    varyCache.set(key, value);
  }
  return value;
}

/** Hinweise an einer Aufgabe des Tests */
export function testHints(row: { blockId: string; level: Level; task: Task }, settings: ExamSettings): string[] {
  const hints: string[] = [];
  let away = false;
  try { away = laterStepGivesAway(row.task); } catch { away = false; }
  if (away) hints.push("Ein späterer Schritt zeigt das Ergebnis eines früheren.");
  if (settings.variants && !varies(row.blockId, row.level, row.task)) hints.push("Diese Aufgabe bekommen alle gleich.");
  return hints;
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  return (
    <label className="te-opt">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

/** Einstellungen des Tests, kompakt über der Liste */
export function TestSettings({ part, onChange }: { part: TestPart; onChange: (next: TestPart) => void }) {
  const { settings } = part;
  const set = (patch: Partial<ExamSettings>) => onChange({ ...part, settings: { ...settings, ...patch } });
  return (
    <fieldset className="te-settings-bar">
      <legend>Einstellungen</legend>
      <Toggle checked={settings.variants} onChange={(value) => set({ variants: value })} label="Eigene Werte je Kind" />
      <Toggle checked={settings.navigation} onChange={(value) => set({ navigation: value })} label="Springen erlauben" />
      <Toggle checked={settings.startCode} onChange={(value) => set({ startCode: value })} label="Startcode" />
      <span className="te-opt-time">
        <Toggle checked={part.timed} onChange={(value) => onChange({ ...part, timed: value, settings: { ...settings, minutes: value ? settings.minutes ?? DEFAULT_TIMED_MINUTES : null } })} label="Bearbeitungszeit" />
        {part.timed && (
          <label className="te-minutes">
            <input
              className="te-num"
              type="number"
              inputMode="numeric"
              min={1}
              max={600}
              value={settings.minutes ?? ""}
              aria-label="Minuten"
              onChange={(event) => set({ minutes: event.target.value ? Math.round(Number(event.target.value)) : null })}
            />
            Minuten
          </label>
        )}
      </span>
    </fieldset>
  );
}

/** Kleines Punkte-Feld direkt an der Aufgabe */
export function PointsField({ value, number, onChange }: { value: string; number: number; onChange: (value: string) => void }) {
  return (
    <label className="te-pts" onClick={(event) => event.stopPropagation()}>
      <input
        className={"te-num small" + (parsePoints(value) === null ? " bad" : "")}
        type="text"
        inputMode="decimal"
        value={value}
        aria-label={`Punkte für Aufgabe ${number}`}
        onChange={(event) => onChange(event.target.value)}
        onFocus={(event) => event.target.select()}
      />
      <span className="muted">{value.trim() === "1" ? "Punkt" : "Punkte"}</span>
    </label>
  );
}

/** Hinweise unter dem Titel der Aufgabe */
export function TestHints({ hints }: { hints: string[] }) {
  if (!hints.length) return null;
  return <span className="te-hints">{hints.map((hint) => <span key={hint}>{hint}</span>)}</span>;
}
