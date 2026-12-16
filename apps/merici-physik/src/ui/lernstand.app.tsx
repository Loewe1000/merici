// Physik-Besonderheiten der Lernstand-Oberfläche (Weiche des Kerns: packages/kern/src/ui/lernstand/lernstandApp.ts).
import { Rocket } from "lucide-react";
import type { LernstandApp } from "@schule/kern/src/ui/lernstand/lernstandApp";
import { CourseLernstand } from "@schule/kurse/src/ui/teacher-course/CourseLernstand";
import { ClassErrors } from "@schule/luecken/src/ui/lernstand/ClassErrors";
import { MistakeExample } from "@schule/luecken/src/ui/lernstand/MistakeExample";
import { BlockErrors } from "@schule/luecken/src/ui/lernstand/HomeworkErrors";
import { PadSettingsDialog } from "./PadSettings";
import { href } from "./router";

export const lernstandApp: LernstandApp = {
  solution: true,
  leicht: () => true,
  errors: {
    href: href.lernstandErrors,
    ClassErrors,
    BlockErrors: (props) => <BlockErrors {...props} title="Häufige Fehler in dieser Übung" blockLink={false} className="bl-errors" emptyText="Im gewählten Zeitraum sind zu dieser Übung keine falschen Eingaben gespeichert." />,
  },
  courses: { icon: <Rocket size={15} aria-hidden="true" />, View: CourseLernstand },
  KidSettings: ({ onClose }) => <PadSettingsDialog onClose={onClose} />,
  MistakeExample,
};
