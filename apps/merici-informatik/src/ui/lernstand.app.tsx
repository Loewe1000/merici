// Informatik-Besonderheiten der Lernstand-Oberfläche (Weiche des Kerns: packages/kern/src/ui/lernstand/lernstandApp.ts):
// kein Lösungsweg („nicht gescheitert“), keine „Häufigen Fehler“, Reiter „Kurse“, „davon auf leicht geschafft“ nur mit Stufen-Übungen.
import { Rocket } from "lucide-react";
import type { LernstandApp } from "@schule/kern/src/ui/lernstand/lernstandApp";
import { CourseLernstand } from "@schule/kurse/src/ui/teacher-course/CourseLernstand";
import { SettingsDialog } from "./Settings";
import { hasGoalBlocks } from "./untilSure";

export const lernstandApp: LernstandApp = {
  solution: false,
  leicht: hasGoalBlocks,
  courses: { icon: <Rocket size={15} aria-hidden="true" />, View: CourseLernstand },
  KidSettings: ({ onClose }) => <SettingsDialog onClose={onClose} />,
};
