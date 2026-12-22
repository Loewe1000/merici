// Informatik-Besonderheiten der Lernstand-Oberfläche (Weiche des Kerns: packages/kern/src/ui/lernstand/lernstandApp.ts):
// kein Lösungsweg („nicht gescheitert“), Reiter „Kurse“, „davon auf leicht geschafft“ nur mit Stufen-Übungen.
import { Rocket } from "lucide-react";
import type { LernstandApp } from "@schule/kern/src/ui/lernstand/lernstandApp";
import { CourseLernstand } from "@schule/kurse/src/ui/teacher-course/CourseLernstand";
import { ClassErrors } from "@schule/luecken/src/ui/lernstand/ClassErrors";
import { BlockErrors } from "@schule/luecken/src/ui/lernstand/HomeworkErrors";
import { MistakeExample } from "@schule/luecken/src/ui/lernstand/MistakeExample";
import { href } from "./router";
import { SettingsDialog } from "./Settings";
import { hasGoalBlocks } from "./untilSure";

export const lernstandApp: LernstandApp = {
  solution: false,
  leicht: hasGoalBlocks,
  errors: {
    href: href.lernstandErrors,
    ClassErrors,
    BlockErrors: (props) => <BlockErrors {...props} title="Häufige Fehler in dieser Übung" blockLink={false} className="bl-errors" emptyText="Im gewählten Zeitraum sind zu dieser Übung keine falschen Eingaben gespeichert." />,
  },
  MistakeExample,
  courses: { icon: <Rocket size={15} aria-hidden="true" />, View: CourseLernstand },
  KidSettings: ({ onClose }) => <SettingsDialog onClose={onClose} />,
};
