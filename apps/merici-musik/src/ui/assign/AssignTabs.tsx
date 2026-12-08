// Reiter der Lehrkraft-Seite „Aufgaben“: Kapitel & Übungen · Aufgabenserien · Trainingspläne. Gemeinsam für AssignPage
// (Übungen, Serien, Pläne), damit alle denselben Kopf zeigen.
import { GraduationCap, ListChecks, ListOrdered } from "lucide-react";
import { href } from "../router";
import { Tabs } from "@schule/kern/src/ui/layout";

export type AssignTabId = "board" | "series" | "plans";

export function AssignTabs({ current, preset }: { current: AssignTabId; /** vorgewählte Klasse (bleibt in den Adressen) */ preset: string | null }) {
  return (
    <Tabs
      label="Was verteilen"
      current={current}
      items={[
        { id: "board", label: "Kapitel & Übungen", short: "Übungen", icon: <GraduationCap size={18} aria-hidden="true" />, href: href.teacherAssign(preset) },
        { id: "series", label: "Aufgabenserien", short: "Serien", icon: <ListOrdered size={18} aria-hidden="true" />, href: href.teacherWorksheets(preset) },
        { id: "plans", label: "Trainingspläne", short: "Pläne", icon: <ListChecks size={18} aria-hidden="true" />, href: href.teacherSheets(preset) },
      ]}
    />
  );
}
