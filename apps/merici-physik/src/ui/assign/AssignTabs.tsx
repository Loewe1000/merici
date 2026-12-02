// Reiter der Lehrkraft-Seite „Aufgaben“: Kapitel & Übungen · Kurse · Aufgabenserien · Trainingspläne. Gemeinsam für AssignPage
// (Übungen, Serien, Pläne) und die Kurs-Seite (packages/kurse, ui/teacher-course), damit alle denselben Kopf zeigen.
import { GraduationCap, ListChecks, ListOrdered, Rocket } from "lucide-react";
import { href } from "../router";
import { Tabs } from "@schule/kern/src/ui/layout";

export type AssignTabId = "board" | "courses" | "series" | "plans";

export function AssignTabs({ current, preset }: { current: AssignTabId; /** vorgewählte Klasse (bleibt in den Adressen) */ preset: string | null }) {
  return (
    <Tabs
      label="Was verteilen"
      current={current}
      items={[
        { id: "board", label: "Kapitel & Übungen", short: "Kapitel", icon: <GraduationCap size={18} aria-hidden="true" />, href: href.teacherAssign(preset) },
        { id: "courses", label: "Kurse", short: "Kurse", icon: <Rocket size={18} aria-hidden="true" />, href: href.teacherCourses(preset) },
        { id: "series", label: "Aufgabenserien", short: "Serien", icon: <ListOrdered size={18} aria-hidden="true" />, href: href.teacherWorksheets(preset) },
        { id: "plans", label: "Trainingspläne", short: "Pläne", icon: <ListChecks size={18} aria-hidden="true" />, href: href.teacherSheets(preset) },
      ]}
    />
  );
}
