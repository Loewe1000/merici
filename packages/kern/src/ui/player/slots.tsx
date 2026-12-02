// Anschlüsse des Aufgaben-Rahmens an die App: Texte, Stufenwahl, Marken, „Aufgabe melden“. Der Kern kennt keine App-Oberfläche;
// jede App meldet ihre Bausteine einmal an (Merici Informatik: ui/exercise/index.ts, Merici Mathe und Merici Physik: packages/luecken/src/frameSlots.ts).
import type { ComponentType } from "react";
import type { Level, Outcome, Task } from "./types";

export interface ReportArgs {
  task: Task;
  title: string;
  taskNumber: number;
  taskCount: number;
  /** Ergebnis der Aufgabe (null = offen) */
  result: { outcome: Outcome; log?: unknown } | null;
  /** Entwurf der Ansicht (Eingaben), falls vorhanden */
  draft: unknown;
  hintShown: boolean;
  /** was die Ansicht über setReportContext angegeben hat */
  context: unknown;
}

export interface FrameSlots {
  /** Text, ggf. mit Formeln (Titel in der Kopfzeile) */
  Text: ComponentType<{ text: string }>;
  /** Text der Lehrkraft (Zwischenkarten) */
  TeacherText: ComponentType<{ text: string }>;
  /** Auswahl der Stufe im Kopfband */
  LevelSeg: ComponentType<{ levels: readonly Level[]; value: Level; onChange: (level: Level) => void }>;
  /** Marken der Ergebnisse (Teil geschafft) */
  RunStrip: ComponentType<{ outcomes: readonly Outcome[]; size?: number }>;
  /** Name der Stufe */
  levelLabel(level: Level): string;
  /** Stufen der Übung; undefined = Übung gibt es nicht (mehr) */
  blockLevels(blockId: string): readonly Level[] | undefined;
  /** zusätzlich hinter dem Titel (Mathe: Niveau-Marke) */
  TitleSuffix?: ComponentType<{ task: Task }>;
  /** Zahl der Schritte einer Aufgabe („Schritt 1 von 2“); fehlt oder 1 = ein Schritt (Punkteflug der Challenge: „Mehr Schritte, mehr Punkte“) */
  stepCount?(task: Task): number;
  /** wird in jedem Rahmen aufgerufen (Hooks erlaubt): z. B. auf Änderungen der Übungen hören und sie während der Runde festhalten */
  useWatchBlocks?: () => void;
  /** „Aufgabe melden“: Dialog und Momentaufnahme; fehlt = kein Knopf */
  report?: {
    Dialog: ComponentType<{ draft: any; onClose: () => void }>;
    draft(args: ReportArgs): unknown;
  };
}

const LABELS: Record<number, string> = { 1: "leicht", 2: "mittel", 3: "schwer" };

const plain: FrameSlots = {
  Text: ({ text }) => <>{text}</>,
  TeacherText: ({ text }) => <>{text}</>,
  LevelSeg: () => null,
  RunStrip: () => null,
  levelLabel: (level) => LABELS[level] ?? String(level),
  blockLevels: () => [1, 2, 3],
};

let slots: FrameSlots = plain;

export function registerFrame(next: Partial<FrameSlots>) {
  slots = { ...slots, ...next };
}

export const frameSlots = (): FrameSlots => slots;
