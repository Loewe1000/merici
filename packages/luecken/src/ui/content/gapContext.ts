// Kontext für den Lücken-Zustand eines Schritts – bewusst in einem eigenen Modul ohne Abhängigkeiten zum Inhalt:
// So bleibt beim Entwickeln (Vite-HMR) dieselbe Kontext-Instanz erhalten, auch wenn sich Block-Dateien ändern.
import { createContext } from "react";
import type { GapInput } from "../../content/types";
import type { Sel } from "./caret";

/** Markierung nach dem Prüfen */
export type GapMark = "error" | "remark" | "ok" | null;

/**
 * edit = Kind gibt ein · done = Schritt richtig gelöst (grün, gesperrt) ·
 * solution = Lösung wird gezeigt (richtige Werte eingefüllt, eigene falsche durchgestrichen)
 */
export type StepMode = "edit" | "done" | "solution";

export interface GapState {
  /** Nummer der Lücke (Reihenfolge wie collectGaps) */
  indexOf: (gap: object) => number;
  inputs: readonly GapInput[];
  set: (index: number, input: GapInput) => void;
  active: number | null;
  activate: (index: number) => void;
  marks: readonly GapMark[];
  mode: StepMode;
  /**
   * Nur Ansicht (Lehrkraft: Protokoll eines Versuchs): Bewertung je Lücke. Gesetzt → nichts ist bearbeitbar,
   * „ok“ wird grün (wie gelöst), „error“ rot, „remark“ gelb, „empty“ und „open“ (Urteil steht aus, nur Freitext) ohne Markierung –
   * ohne die Lösung zu zeigen.
   */
  review?: readonly ("ok" | "error" | "remark" | "empty" | "open")[];
  /**
   * Cursor im aktiven Feld (Index im Eingabetext; sub = Teilfeld, z. B. „op“/„line“ der Umformungskette). Fehlt er,
   * steht der Cursor am Ende.
   */
  caret?: { index: number; sub?: string; sel: Sel } | null;
  /** Cursor bzw. Auswahl setzen (Tippen/Ziehen im Feld) */
  setCaret?: (index: number, sel: Sel, sub?: string) => void;
  /** frühere Zeile (Stimmt, aber noch nicht fertig → neue Zeile): nur Anzeige, ohne data-gap */
  frozen?: boolean;
  /** zum nächsten/vorigen Feld (MathLive-Feld: → am Ende, ← am Anfang) */
  move?: (direction: 1 | -1) => void;
  /** Enter in einem Texteingabefeld der Ansicht (Freitext): wie der Hauptknopf („Prüfen“) */
  submit?: () => void;
  /** abgeschlossene Auswahl-Schritte kompakt zeigen (nur die richtige Antwort als Chip) – Aufgaben-Player */
  compact?: boolean;
  /** höchste geöffnete Tippstufe des Schritts (0 = keine): Geräte der Informatik zeigen damit Stützen wie die Stellenwerte */
  hintLevel?: number;
}

export const GapContext = createContext<GapState | null>(null);
