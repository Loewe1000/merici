// Reiter der Lehrkraft-Seite „Aufgaben“. Gemeinsam für AssignPage und die Kursseite (packages/kurse, ui/teacher-course), damit beide denselben Kopf zeigen.
import { ClipboardCheck, GraduationCap, ListChecks, ListOrdered, Rocket } from "lucide-react";
import { href } from "../router";
import { Tabs } from "@schule/kern/src/ui/layout";

export type AssignTabId = "board" | "courses" | "series" | "tests" | "plans";

export function AssignTabs({ current, preset }: { current: AssignTabId; /** vorgewählte Klasse (bleibt in den Adressen) */ preset: string | null }) {
  return (
    <Tabs
      label="Was verteilen"
      current={current}
      items={[
        { id: "board", label: "Kapitel & Übungen", short: "Kapitel", icon: <GraduationCap size={18} aria-hidden="true" />, href: href.teacherAssign(preset) },
        { id: "courses", label: "Kurse", icon: <Rocket size={18} aria-hidden="true" />, href: href.teacherCourses(preset) },
        { id: "series", label: "Aufgabenserien", short: "Serien", icon: <ListOrdered size={18} aria-hidden="true" />, href: href.teacherWorksheets(preset) },
        { id: "tests", label: "Tests", icon: <ClipboardCheck size={18} aria-hidden="true" />, href: href.teacherTests(preset) },
        { id: "plans", label: "Trainingspläne", short: "Pläne", icon: <ListChecks size={18} aria-hidden="true" />, href: href.teacherSheets(preset) },
      ]}
    />
  );
}
