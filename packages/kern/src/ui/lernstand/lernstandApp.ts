// Weiche des Kerns für die Lernstand-Oberfläche (LernstandTab, StudentPage, TalkSheet, MyProgress, Status):
// Was ein Fach anders macht, steht in `src/ui/lernstand.app.tsx` der App (@app) und wird hier nur beschrieben.
import type { ComponentType, ReactNode } from "react";
import type { RangePreset } from "@app/src/shared/lernstand";
import type { ClassInfo } from "@app/src/shared/api-types";
import type { MyMistakeExample } from "../../shared/my-rounds";
import type { StudentFrom } from "@app/src/ui/router";

export interface LernstandApp {
  /**
   * true: „ohne Lösungsweg“ ist das Maß (Mathe, Physik: Lösungsweg zeigen zählt als Hilfe).
   * false: „nicht gescheitert“ (Informatik, ohne Lösungsweg-Knopf); dazu keine Tipp-/Lösungsweg-Karte.
   */
  solution: boolean;
  /** „davon auf leicht geschafft“ und das Ziel „mittel“ zeigen (nur sinnvoll mit Übungen in mehreren Stufen) */
  leicht: () => boolean;
  /** Reiter „Häufige Fehler“ und die Fehler je Übung auf der Übungsseite; fehlt: kein Reiter, alte Adressen zeigen „Kapitel“ */
  errors?: {
    href: (classId: string, blockIds?: readonly string[], open?: string | null) => string;
    /** Inhalt des Reiters */
    ClassErrors: ComponentType<{ classId: string; classes: readonly ClassInfo[]; preset: RangePreset; canEdit: boolean; blockIds?: string[]; openId?: string }>;
    /** „Häufige Fehler in dieser Übung“ auf der Übungsseite (BlockLevel) */
    BlockErrors: ComponentType<{ classId: string; classes: readonly ClassInfo[]; blockId: string; preset: RangePreset; kidFrom: StudentFrom }>;
  };
  /** Eigenes Beispiel eines Kindes zu einem häufigen Fehler („Stärken und Fehler“); fehlt: Karte ohne Beispiel */
  MistakeExample?: ComponentType<{ example: MyMistakeExample }>;
  /** Reiter „Kurse“ (Kurs-Lernstand der Klasse); fehlt: kein Reiter */
  courses?: {
    icon: ReactNode;
    View: ComponentType<{ classId: string; world?: string; canEdit: boolean }>;
  };
  /** Einstellungen im Kindermenü (Tastenfeld, Schrift …) */
  KidSettings: ComponentType<{ onClose: () => void }>;
}
