// Zeile „Kurs“ in „Jetzt wichtig“ (UI-Plan P4): Startseite und Klassen-Überblick bauen sie gleich (Merici Physik, Merici Informatik).
// Titel und Knopf öffnen das Fenster mit dem Level des Kindes, deshalb „Ansehen …“ (Regel: „›“ öffnet eine Seite, „…“ ein Fenster).
// Kein eigenes (i) je Zeile: „hängt“ erklärt das (i) im Kartenkopf (höchstens ein (i) je Karte, UI-Plan P7).
import type { NowEntry } from "@schule/kern/src/ui/NowList";
import type { CourseStuckKid } from "../../shared/course-teacher";

export function courseStuckEntry(k: CourseStuckKid, o: { shortName: string; many?: boolean; onOpen: () => void }): NowEntry {
  return {
    kind: "kurs", key: "cs" + k.studentId + k.taskId, classId: k.classId, className: o.many ? k.className : undefined,
    title: `Kurs: ${o.shortName} hängt bei „${k.taskTitle}“`, sub: `${k.attempts} ${k.attempts === 1 ? "Abgabe" : "Abgaben"}`, tip: k.name,
    open: { onClick: o.onOpen }, action: { label: "Ansehen …", onClick: o.onOpen },
  };
}
