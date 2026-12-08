// Besonderheiten der Musik-App in der Lernstand-Oberfläche (Weiche des Kerns: packages/kern/src/ui/lernstand/lernstandApp.ts):
// kein Lösungsweg („nicht gescheitert“), keine „Häufigen Fehler“, „davon auf leicht geschafft“ nur mit Stufen-Übungen.
import type { LernstandApp } from "@schule/kern/src/ui/lernstand/lernstandApp";
import { SettingsDialog } from "./Settings";
import { hasGoalBlocks } from "./untilSure";

export const lernstandApp: LernstandApp = {
  solution: false,
  leicht: hasGoalBlocks,
  KidSettings: ({ onClose }) => <SettingsDialog onClose={onClose} />,
};
